const http = require('http');
const logger = require('../utils/logger');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:5001';

/**
 * Sends feature vector to Python Isolation Forest microservice.
 * Falls back to local mathematical anomaly evaluator if microservice is offline.
 */
async function analyzeTelemetry(features) {
  try {
    const url = new URL('/api/ai/detect', AI_SERVICE_URL);
    const postData = JSON.stringify({ features });

    const response = await new Promise((resolve, reject) => {
      const req = http.request(
        {
          hostname: url.hostname,
          port: url.port,
          path: url.pathname,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(postData)
          },
          timeout: 2500
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => { data += chunk; });
          res.on('end', () => {
            try {
              resolve(JSON.parse(data));
            } catch (e) {
              reject(new Error('Invalid JSON from AI service'));
            }
          });
        }
      );

      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('AI microservice request timed out'));
      });

      req.write(postData);
      req.end();
    });

    if (response && response.success && response.data) {
      return response.data;
    }
    throw new Error('AI service returned non-success response');
  } catch (err) {
    logger.warn(`Python AI Microservice unavailable (${err.message}). Using local calibrated Isolation / Anomaly fallback.`);
    return fallbackLocalEvaluator(features);
  }
}

/**
 * Deterministic local mathematical anomaly evaluation fallback
 */
function fallbackLocalEvaluator(features) {
  const failedLogins = Number(features.failed_login_count_15m || 0);
  const connRate = Number(features.conn_per_min || 0);
  const egressMb = Number(features.egress_bytes_mb || 0);
  const portsCount = Number(features.unique_dest_ports || 0);
  const offHours = Number(features.off_hours_flag || 0);
  const privEsc = Number(features.privilege_escalation_flag || 0);
  const restrictedDom = Number(features.restricted_domain_queries || 0);

  let anomalyScore = 0.15;
  const significantDrivers = [];

  if (failedLogins >= 5) {
    anomalyScore -= Math.min(0.35, failedLogins * 0.05);
    significantDrivers.push(`${failedLogins} failed authentication attempts within 15 minutes`);
  }
  if (connRate > 80) {
    anomalyScore -= Math.min(0.3, (connRate - 80) * 0.003);
    significantDrivers.push(`High connection frequency of ${connRate} requests/min`);
  }
  if (egressMb > 100) {
    anomalyScore -= Math.min(0.4, (egressMb - 100) * 0.0005);
    significantDrivers.push(`Egress volume of ${egressMb.toFixed(2)} MB exceeding typical operating baseline`);
  }
  if (portsCount >= 10) {
    anomalyScore -= Math.min(0.35, portsCount * 0.015);
    significantDrivers.push(`Port diversity index of ${portsCount} unique ports (reconnaissance/scan pattern)`);
  }
  if (offHours > 0) {
    anomalyScore -= 0.15;
    significantDrivers.push(`Activity occurred outside normal business operating hours`);
  }
  if (privEsc > 0) {
    anomalyScore -= 0.5;
    significantDrivers.push(`Unauthorized privilege escalation attempt detected`);
  }
  if (restrictedDom > 0) {
    anomalyScore -= 0.35;
    significantDrivers.push(`${restrictedDom} access queries directed at institution-restricted domain(s)`);
  }

  const isAnomaly = anomalyScore < 0.0;
  let riskLevel = 'Low';
  let riskScore = 20;

  if (anomalyScore < -0.3 || privEsc > 0 || egressMb > 2000) {
    riskLevel = 'Critical';
    riskScore = 92;
  } else if (anomalyScore < -0.1 || failedLogins >= 5 || restrictedDom > 0) {
    riskLevel = 'High';
    riskScore = 78;
  } else if (isAnomaly || significantDrivers.length > 0) {
    riskLevel = 'Medium';
    riskScore = 55;
  }

  const explanation = significantDrivers.length > 0
    ? `CyberMind identified this activity because the monitored entity exhibited statistical deviation: ${significantDrivers.join('; ')}. (Anomaly Score: ${anomalyScore.toFixed(3)}).`
    : 'System telemetry aligns with standard baseline operating boundaries.';

  return {
    is_anomaly: isAnomaly,
    anomaly_score: Number(anomalyScore.toFixed(4)),
    risk_level: riskLevel,
    risk_score: riskScore,
    feature_contributions: {
      failed_login_count_15m: { observed_value: failedLogins, is_elevated: failedLogins >= 5 },
      conn_per_min: { observed_value: connRate, is_elevated: connRate > 80 },
      egress_bytes_mb: { observed_value: egressMb, is_elevated: egressMb > 100 },
      unique_dest_ports: { observed_value: portsCount, is_elevated: portsCount >= 10 },
      off_hours_flag: { observed_value: offHours, is_elevated: offHours > 0 },
      privilege_escalation_flag: { observed_value: privEsc, is_elevated: privEsc > 0 },
      restricted_domain_queries: { observed_value: restrictedDom, is_elevated: restrictedDom > 0 }
    },
    explanation
  };
}

module.exports = {
  analyzeTelemetry
};

