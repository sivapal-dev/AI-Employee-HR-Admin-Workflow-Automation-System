import jwt
from datetime import datetime, timedelta
from functools import wraps
from flask import request, jsonify, current_app
from models import User

def generate_token(user_id, role):
    """
    Generates a secure JWT token for a user session
    """
    try:
        payload = {
            'exp': datetime.utcnow() + timedelta(hours=current_app.config['JWT_EXPIRATION_HOURS']),
            'iat': datetime.utcnow(),
            'sub': user_id,
            'role': role
        }
        return jwt.encode(
            payload,
            current_app.config['SECRET_KEY'],
            algorithm='HS256'
        )
    except Exception as e:
        return str(e)

def token_required(f):
    """
    Decorator to protect routes - checks for a valid JWT Bearer token
    """
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        # Check HTTP Authorization header
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith("Bearer "):
                token = auth_header.split(" ")[1]
        
        if not token:
            return jsonify({'message': 'Authorization token is missing!'}), 401
        
        try:
            # Decode payload
            payload = jwt.decode(token, current_app.config['SECRET_KEY'], algorithms=['HS256'])
            current_user = User.query.get(payload['sub'])
            if not current_user:
                return jsonify({'message': 'User associated with this token was not found!'}), 401
        except jwt.ExpiredSignatureError:
            return jsonify({'message': 'Token has expired! Please log in again.'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'message': 'Invalid token! Please check your credentials.'}), 401
            
        return f(current_user, *args, **kwargs)
    
    return decorated

def role_required(*roles):
    """
    Decorator to restrict route access to specific roles (e.g., 'admin', 'hr')
    Must be chained under @token_required:
    
    @token_required
    @role_required('admin', 'hr')
    def get_details(current_user):
        ...
    """
    def decorator(f):
        @wraps(f)
        def decorated(current_user, *args, **kwargs):
            if current_user.role not in roles:
                return jsonify({
                    'message': f'Access denied! Access is restricted to roles: {", ".join(roles)}.'
                }), 403
            return f(current_user, *args, **kwargs)
        return decorated
    return decorator
