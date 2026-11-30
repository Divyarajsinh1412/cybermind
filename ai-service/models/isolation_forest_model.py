"""
CyberMind AI Anomaly Detection Engine
Using scikit-learn Isolation Forest with Natural Language Explainability (XAI)
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
import joblib
import os

FEATURE_NAMES = [
    'failed_login_count_15m',
    'conn_per_min',
    'egress_bytes_mb',
    'unique_dest_ports',
    'off_hours_flag',
    'privilege_escalation_flag',
    'restricted_domain_queries'
]

# Baseline statistical means and standard deviations for normal system behavior
BASELINE_STATS = {
    'failed_login_count_15m': {'mean': 0.15, 'std': 0.45},
    'conn_per_min': {'mean': 18.0, 'std': 10.5},
    'egress_bytes_mb': {'mean': 4.5, 'std': 8.0},
    'unique_dest_ports': {'mean': 2.2, 'std': 1.8},
    'off_hours_flag': {'mean': 0.05, 'std': 0.22},
    'privilege_escalation_flag': {'mean': 0.0, 'std': 0.01},
    'restricted_domain_queries': {'mean': 0.0, 'std': 0.01}
}


class CyberMindAnomalyDetector:
    def __init__(self, contamination=0.08, random_state=42):
        self.contamination = contamination
        self.random_state = random_state
        self.model = IsolationForest(
            n_estimators=120,
            max_samples='auto',
            contamination=self.contamination,
            random_state=self.random_state
        )
        self.is_trained = False
        self._train_baseline()

    def _train_baseline(self):
        """Train baseline model on synthesized normal organizational telemetry"""
        np.random.seed(self.random_state)
        n_samples = 2500

        # Normal activity distributions
        failed_logins = np.random.poisson(lam=0.15, size=n_samples)
        conn_rate = np.random.normal(loc=18.0, scale=8.0, size=n_samples).clip(0, 100)
        egress_mb = np.random.exponential(scale=4.5, size=n_samples).clip(0, 50)
        dest_ports = np.random.poisson(lam=2, size=n_samples).clip(1, 10)
        off_hours = np.random.choice([0, 1], p=[0.95, 0.05], size=n_samples)
        priv_esc = np.zeros(n_samples)
        restricted_dom = np.zeros(n_samples)

        X_normal = np.column_stack([
            failed_logins,
            conn_rate,
            egress_mb,
            dest_ports,
            off_hours,
            priv_esc,
            restricted_dom
        ])

        # Add small proportion of obvious synthetic anomalous outliers to calibrate boundary
        n_anom = int(n_samples * self.contamination)
        anom_logins = np.random.randint(5, 30, size=n_anom)
        anom_conn = np.random.uniform(150, 600, size=n_anom)
        anom_egress = np.random.uniform(500, 5000, size=n_anom)
        anom_ports = np.random.randint(15, 120, size=n_anom)
        anom_off_hours = np.random.choice([0, 1], p=[0.3, 0.7], size=n_anom)
        anom_priv = np.random.choice([0, 1], p=[0.4, 0.6], size=n_anom)
        anom_dom = np.random.randint(1, 10, size=n_anom)

        X_anom = np.column_stack([
            anom_logins,
            anom_conn,
            anom_egress,
            anom_ports,
            anom_off_hours,
            anom_priv,
            anom_dom
        ])

        X_combined = np.vstack([X_normal, X_anom])
        self.model.fit(X_combined)
        self.is_trained = True

    def predict(self, feature_dict):
        """
        Evaluate single feature vector.
        Returns:
            - is_anomaly (bool)
            - anomaly_score (float): -1.0 to 1.0 (negative indicates anomaly)
            - risk_level (str): Critical, High, Medium, Low, Informational
            - feature_contributions (dict): Z-scores and deviation weights
            - explanation (str): Human-readable natural language summary
        """
        # Vectorize
        vector = []
        for feat in FEATURE_NAMES:
            val = float(feature_dict.get(feat, 0.0))
            vector.append(val)

        X = np.array([vector])

        # Raw anomaly score: the lower, the more abnormal. Typically in [-0.5, 0.5]
        raw_score = float(self.model.decision_function(X)[0])
        pred_label = int(self.model.predict(X)[0]) # -1 = anomaly, 1 = normal

        # Normalized anomaly score [-1.0, 1.0]
        # In sklearn, raw_score < 0 means anomaly
        is_anomaly = bool(pred_label == -1 or raw_score < 0.0)

        # Feature contribution analysis (Z-score calculation against baseline distribution)
        contributions = {}
        significant_drivers = []

        for i, feat in enumerate(FEATURE_NAMES):
            val = vector[i]
            mean = BASELINE_STATS[feat]['mean']
            std = max(BASELINE_STATS[feat]['std'], 0.001)
            z_score = round((val - mean) / std, 2)
            contributions[feat] = {
                'observed_value': val,
                'baseline_mean': mean,
                'z_score': z_score,
                'is_elevated': bool(z_score > 2.5 or (feat in ['privilege_escalation_flag', 'restricted_domain_queries'] and val > 0))
            }

            if contributions[feat]['is_elevated']:
                significant_drivers.append((feat, val, z_score))

        # Risk Classification
        if raw_score < -0.25 or feature_dict.get('privilege_escalation_flag', 0) > 0 or feature_dict.get('egress_bytes_mb', 0) > 2000:
            risk_level = 'Critical'
            risk_score = int(np.clip(85 + abs(raw_score) * 40, 85, 99))
        elif raw_score < -0.10 or feature_dict.get('failed_login_count_15m', 0) >= 5 or feature_dict.get('restricted_domain_queries', 0) > 0:
            risk_level = 'High'
            risk_score = int(np.clip(65 + abs(raw_score) * 35, 65, 84))
        elif is_anomaly or len(significant_drivers) > 0:
            risk_level = 'Medium'
            risk_score = int(np.clip(45 + abs(raw_score) * 30, 45, 64))
        elif raw_score < 0.15:
            risk_level = 'Low'
            risk_score = int(np.clip(20 + (0.15 - raw_score) * 100, 20, 44))
        else:
            risk_level = 'Informational'
            risk_score = max(5, int(15 - raw_score * 20))

        # Human-Readable Explainable AI (XAI) Synthesis
        explanation = self._generate_explanation(vector, significant_drivers, raw_score, is_anomaly)

        return {
            'is_anomaly': is_anomaly,
            'anomaly_score': round(raw_score, 4),
            'risk_level': risk_level,
            'risk_score': risk_score,
            'feature_contributions': contributions,
            'explanation': explanation
        }

    def _generate_explanation(self, vector, significant_drivers, raw_score, is_anomaly):
        """Constructs human-readable explainability paragraph without misleading certainty claims"""
        if not is_anomaly and not significant_drivers:
            return "Activity is consistent with established normal operating baselines. No significant behavioral deviations observed."

        reasons = []
        for feat, val, z_score in significant_drivers:
            if feat == 'failed_login_count_15m':
                reasons.append(f"{int(val)} failed authentication attempts in 15 minutes ({z_score}x standard deviation from baseline mean of 0.15)")
            elif feat == 'conn_per_min':
                reasons.append(f"Connection rate of {val}/min ({z_score} standard deviations above normal average of 18/min)")
            elif feat == 'egress_bytes_mb':
                reasons.append(f"Outbound egress volume reached {val:.2f} MB, significantly exceeding the baseline profile")
            elif feat == 'unique_dest_ports':
                reasons.append(f"Port diversity index indicates queries across {int(val)} distinct destination ports (characteristic of network reconnaissance or port scanning)")
            elif feat == 'off_hours_flag':
                reasons.append("Activity occurred during abnormal non-business / overnight hours")
            elif feat == 'privilege_escalation_flag':
                reasons.append("Unauthorized attempt to elevate to administrative or root privilege detected")
            elif feat == 'restricted_domain_queries':
                reasons.append(f"{int(val)} queries targeting institution-restricted domain(s) during an active exam session")

        if reasons:
            explanation = "CyberMind flagged this activity because the monitored entity exhibited significant statistical deviation: " + "; ".join(reasons) + f". (Isolation Forest anomaly score: {raw_score:.3f})."
        else:
            explanation = f"Multi-variable feature isolation identified an abnormal pattern of behavior across network telemetry (Score: {raw_score:.3f})."

        return explanation


# Singleton instance
detector = CyberMindAnomalyDetector()

