"""
CyberMind PTDL – Pre-Firewall Threat Detection Layer
Dedicated Network Anomaly Detection Engine using Isolation Forest & Explainable Feature Pipeline
"""

import numpy as np
from sklearn.ensemble import IsolationForest

PTDL_FEATURE_NAMES = [
    'conn_per_window',          # Connection attempts per time window
    'unique_dest_ports',        # Unique destination ports probed
    'failed_auth_count',        # Failed authentication count
    'dns_query_frequency',      # DNS query frequency per min
    'outbound_bytes_mb',        # Outbound data volume in MB
    'conn_duration_sec',        # Connection duration in seconds
    'traffic_frequency_score',  # Traffic burstiness / frequency index (0.0 - 10.0)
    'dest_reputation_score'     # Destination threat reputation (0.0 - 100.0)
]

PTDL_BASELINE_STATS = {
    'conn_per_window': {'mean': 15.0, 'std': 8.5},
    'unique_dest_ports': {'mean': 2.0, 'std': 1.4},
    'failed_auth_count': {'mean': 0.1, 'std': 0.4},
    'dns_query_frequency': {'mean': 4.2, 'std': 3.1},
    'outbound_bytes_mb': {'mean': 3.8, 'std': 6.2},
    'conn_duration_sec': {'mean': 45.0, 'std': 60.0},
    'traffic_frequency_score': {'mean': 1.2, 'std': 0.9},
    'dest_reputation_score': {'mean': 2.0, 'std': 5.0}
}


class PTDLNetworkAnomalyDetector:
    def __init__(self, contamination=0.07, random_state=42):
        self.contamination = contamination
        self.random_state = random_state
        self.model = IsolationForest(
            n_estimators=150,
            max_samples='auto',
            contamination=self.contamination,
            random_state=self.random_state
        )
        self.is_trained = False
        self._train_baseline()

    def _train_baseline(self):
        """Train baseline model on synthesized pre-firewall normal flow distribution"""
        np.random.seed(self.random_state)
        n_samples = 3000

        # Normal organizational network distributions
        conn_window = np.random.normal(loc=15.0, scale=6.0, size=n_samples).clip(1, 80)
        dest_ports = np.random.poisson(lam=1.8, size=n_samples).clip(1, 8)
        failed_auth = np.random.poisson(lam=0.1, size=n_samples).clip(0, 3)
        dns_freq = np.random.normal(loc=4.2, scale=2.5, size=n_samples).clip(0, 25)
        outbound_mb = np.random.exponential(scale=3.8, size=n_samples).clip(0.01, 45.0)
        duration_sec = np.random.exponential(scale=45.0, size=n_samples).clip(0.1, 600.0)
        freq_score = np.random.normal(loc=1.2, scale=0.8, size=n_samples).clip(0.1, 4.0)
        rep_score = np.random.exponential(scale=1.5, size=n_samples).clip(0, 15.0)

        X_normal = np.column_stack([
            conn_window,
            dest_ports,
            failed_auth,
            dns_freq,
            outbound_mb,
            duration_sec,
            freq_score,
            rep_score
        ])

        # Synthesize calibrated anomalies (e.g. port scans, C2 beacons, exfiltration)
        n_anom = int(n_samples * self.contamination)
        anom_conn = np.random.uniform(120, 800, size=n_anom)
        anom_ports = np.random.randint(15, 200, size=n_anom)
        anom_auth = np.random.randint(5, 50, size=n_anom)
        anom_dns = np.random.uniform(30, 200, size=n_anom)
        anom_outbound = np.random.uniform(500, 4500, size=n_anom)
        anom_duration = np.random.uniform(1800, 14400, size=n_anom)
        anom_freq = np.random.uniform(6.0, 10.0, size=n_anom)
        anom_rep = np.random.uniform(60.0, 100.0, size=n_anom)

        X_anom = np.column_stack([
            anom_conn,
            anom_ports,
            anom_auth,
            anom_dns,
            anom_outbound,
            anom_duration,
            anom_freq,
            anom_rep
        ])

        X_all = np.vstack([X_normal, X_anom])
        self.model.fit(X_all)
        self.is_trained = True

    def extract_features(self, raw_flow):
        """Extract and clean raw network flow dictionary into standardized vector"""
        features = {}
        for feat in PTDL_FEATURE_NAMES:
            val = float(raw_flow.get(feat, 0.0))
            features[feat] = max(0.0, val)
        return features

    def evaluate(self, raw_flow):
        """
        Evaluate raw flow telemetry.
        Returns:
            - is_anomaly (bool)
            - anomaly_score (float): -1.0 to +1.0 (unsupervised statistical distance)
            - risk_level (str): Critical, High, Medium, Low, Informational
            - risk_score (int): 0-100
            - feature_contributions (dict): Z-scores and deviation weights
            - explanation (str): Human-readable natural language justification
            - methodological_disclosure (str): Clear statistical boundary notice
        """
        feats = self.extract_features(raw_flow)
        vector = [feats[name] for name in PTDL_FEATURE_NAMES]
        X = np.array([vector])

        raw_score = float(self.model.decision_function(X)[0])
        pred_label = int(self.model.predict(X)[0])
        is_anomaly = bool(pred_label == -1 or raw_score < 0.0)

        # Standardized Z-Score calculation against baseline
        contributions = {}
        significant_drivers = []

        for i, feat in enumerate(PTDL_FEATURE_NAMES):
            val = vector[i]
            mean = PTDL_BASELINE_STATS[feat]['mean']
            std = max(PTDL_BASELINE_STATS[feat]['std'], 0.001)
            z_score = round((val - mean) / std, 2)
            is_elevated = bool(z_score > 2.5 or (feat in ['dest_reputation_score', 'failed_auth_count'] and val > 5))

            contributions[feat] = {
                'observed_value': val,
                'baseline_mean': mean,
                'z_score': z_score,
                'is_elevated': is_elevated
            }

            if is_elevated:
                significant_drivers.append((feat, val, z_score))

        # Risk Classification (Multi-factor weighting)
        if raw_score < -0.25 or feats['dest_reputation_score'] >= 80.0 or feats['outbound_bytes_mb'] > 2000:
            risk_level = 'Critical'
            risk_score = int(np.clip(85 + abs(raw_score) * 35, 85, 98))
        elif raw_score < -0.10 or feats['failed_auth_count'] >= 10 or feats['unique_dest_ports'] >= 15:
            risk_level = 'High'
            risk_score = int(np.clip(65 + abs(raw_score) * 30, 65, 84))
        elif is_anomaly or len(significant_drivers) > 0:
            risk_level = 'Medium'
            risk_score = int(np.clip(45 + abs(raw_score) * 25, 45, 64))
        elif raw_score < 0.15:
            risk_level = 'Low'
            risk_score = int(np.clip(20 + (0.15 - raw_score) * 100, 20, 44))
        else:
            risk_level = 'Informational'
            risk_score = max(5, int(15 - raw_score * 20))

        # Explainable AI synthesis
        explanation = self._build_explanation(feats, significant_drivers, raw_score, is_anomaly)

        return {
            'is_anomaly': is_anomaly,
            'anomaly_score': round(raw_score, 4),
            'risk_level': risk_level,
            'risk_score': risk_score,
            'feature_contributions': contributions,
            'explanation': explanation,
            'methodological_disclosure': 'Unsupervised Isolation Forest score indicates relative statistical divergence from baseline traffic profile; score does not denote a calibrated attack probability.'
        }

    def _build_explanation(self, feats, significant_drivers, raw_score, is_anomaly):
        if not is_anomaly and not significant_drivers:
            return "Flow characteristics align with normal pre-firewall traffic distributions. No statistically anomalous deviations detected."

        points = []
        for feat, val, z in significant_drivers:
            if feat == 'unique_dest_ports':
                points.append(f"Destination port diversity probed {int(val)} distinct ports (+{z}σ deviation from normal average of 2.0)")
            elif feat == 'failed_auth_count':
                points.append(f"Authentication failure count reached {int(val)} attempts within monitoring window")
            elif feat == 'outbound_bytes_mb':
                points.append(f"Outbound transfer volume of {val} MB exceeds normal flow baseline by +{z}σ")
            elif feat == 'dns_query_frequency':
                points.append(f"DNS query rate of {val}/min indicates high-frequency resolution activity (+{z}σ)")
            elif feat == 'dest_reputation_score':
                points.append(f"Destination threat intelligence score is {val}/100, matching known scanner or C2 infrastructure")
            elif feat == 'conn_per_window':
                points.append(f"Connection rate of {val}/window shows +{z}σ burstiness above normal")

        if points:
            return "Isolation Forest flagged network anomaly due to: " + "; ".join(points) + f". Overall divergence score: {round(raw_score, 4)}."
        return f"Behavioral network deviation detected by multi-tree isolation partitioning (Score: {round(raw_score, 4)})."


# Global singleton instance
ptdl_detector = PTDLNetworkAnomalyDetector()
