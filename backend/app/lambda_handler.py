"""AWS Lambda starts here. Everywhere else, uvicorn runs app.main directly."""

from mangum import Mangum

from app.main import app

handler = Mangum(app, lifespan="off")
