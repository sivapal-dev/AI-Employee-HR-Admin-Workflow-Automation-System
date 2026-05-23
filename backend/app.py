from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from models import db
from routes import auth_bp, admin_bp, hr_bp, employee_bp

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    
    # Enable CORS for React frontend (allow credentials, headers)
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    
    # Initialize DB
    db.init_app(app)
    
    # Register Blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(hr_bp, url_prefix='/api/hr')
    app.register_blueprint(employee_bp, url_prefix='/api/employee')
    
    # Core health checks
    @app.route('/health', methods=['GET'])
    def health_check():
        return jsonify({
            'status': 'healthy',
            'system': 'AI Agent HR & Admin Workflow Automation System',
            'database': 'Connected'
        }), 200
        
    # Global Error Handler
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({'message': 'Resource not found!'}), 404
        
    @app.errorhandler(500)
    def server_error(error):
        return jsonify({'message': 'Internal Server Error!'}), 500
        
    # Auto-create tables in DB
    with app.app_context():
        db.create_all()
        
    return app

if __name__ == '__main__':
    app = create_app()
    # Run on port 5000 by default
    app.run(host='0.0.0.0', port=5000, debug=True)
