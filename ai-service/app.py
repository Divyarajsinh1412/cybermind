"""
CyberMind AI Anomaly Detection Microservice
Flask REST API exposing Isolation Forest and Explainable AI
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from models.isolation_forest_model import detector, FEATURE_NAMES
from models.ptdl_anomaly_detector import ptdl_detector, PTDL_FEATURE_NAMES

app = Flask(__name__)
CORS(app)


@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'healthy',
        'service': 'CyberMind AI Anomaly Detection Engine',
        'model': 'Isolation Forest (scikit-learn)',
        'is_trained': detector.is_trained,
        'features': FEATURE_NAMES
    })


@app.route('/api/ai/detect', methods=['POST'])
def detect():
    try:
        data = request.get_json(force=True) or {}
        features = data.get('features', data)

        result = detector.predict(features)

        return jsonify({
            'success': True,
            'data': result
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@app.route('/api/ai/ptdl-evaluate', methods=['POST'])
def ptdl_evaluate():
    """
    Evaluates Pre-Firewall Threat Detection Layer (PTDL) raw network flow telemetry.
    Extracts 8-dimensional feature vector, normalizes against pre-firewall baseline,
    computes Isolation Forest statistical divergence, and provides XAI breakdown.
    """
    try:
        data = request.get_json(force=True) or {}
        flow = data.get('flow', data)

        result = ptdl_detector.evaluate(flow)

        return jsonify({
            'success': True,
            'data': result
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@app.route('/api/ai/train', methods=['POST'])
def train():
    try:
        detector._train_baseline()
        return jsonify({
            'success': True,
            'message': 'Baseline Isolation Forest model retrained successfully'
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


if __name__ == '__main__':
    print("[CyberMind AI] Starting Anomaly Detection Microservice on http://127.0.0.1:5001...")
    app.run(host='127.0.0.1', port=5001, debug=False)

