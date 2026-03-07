import boto3
from app.config import settings

def get_ses_client(region: str | None = None):
    # If no region is provided, fallback to the default from .env
    client_region = region or settings.AWS_REGION
    
    return boto3.client(
        'sesv2',
        region_name=client_region,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY
    )
