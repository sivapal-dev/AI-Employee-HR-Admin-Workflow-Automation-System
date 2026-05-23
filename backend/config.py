import os

BASE_DIR = os.path.abspath(os.path.dirname(__file__))

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY', 'dev_jwt_secret_key_change_in_production_12984710')
    JWT_EXPIRATION_HOURS = int(os.environ.get('JWT_EXPIRATION_HOURS', 24))
    
    # SQLAlchemy configuration - default to SQLite, but support MySQL out of the box
    # Example for MySQL: mysql+pymysql://user:password@localhost/hr_db
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        'DATABASE_URL', 
        f'sqlite:///{os.path.join(BASE_DIR, "hr_automation.db")}'
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # AI System Configs
    MOCK_EMAIL_SENDS = True
    SIMULATED_EMAIL_LOG = os.path.join(BASE_DIR, 'simulated_emails.log')
    UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
    
    # Create upload directory if it doesn't exist
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)
