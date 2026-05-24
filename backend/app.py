from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, HttpUrl, field_validator
from typing import Optional, List, Dict
import urllib.parse

app = FastAPI(
    title="User Profile Card Generator API",
    description="Backend API for validating and formatting user profiles",
    version="1.0.0"
)

# Enable CORS for frontend-backend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for simplicity in local dev. Can restrict in production.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class SocialLinks(BaseModel):
    github: Optional[str] = None
    linkedin: Optional[str] = None
    twitter: Optional[str] = None
    instagram: Optional[str] = None
    website: Optional[str] = None

class ProfileRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=50, description="Full name of the user")
    bio: str = Field(..., min_length=1, max_length=250, description="Short bio about the user")
    avatar_url: Optional[str] = Field(None, description="URL of the profile image")
    skills: str = Field(..., description="Comma-separated list of skills")
    social_links: Optional[SocialLinks] = Field(default_factory=SocialLinks, description="Optional social links")

    @field_validator('name', 'bio', 'skills')
    @classmethod
    def check_not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Value cannot be empty or just whitespace.")
        return v.strip()

class ProfileResponse(BaseModel):
    name: str
    bio: str
    avatar_url: str
    skills: List[str]
    social_links: Dict[str, str]
    is_default_avatar: bool

def is_valid_url(url: str) -> bool:
    if not url:
        return False
    try:
        result = urllib.parse.urlparse(url)
        # Ensure it has a scheme (http or https) and a network location (domain)
        return all([result.scheme in ['http', 'https'], result.netloc])
    except Exception:
        return False

@app.post("/generate-profile", response_model=ProfileResponse)
async def generate_profile(profile: ProfileRequest):
    # Process skills: split by comma, strip whitespace, and filter out empty strings
    skills_list = [skill.strip() for skill in profile.skills.split(",") if skill.strip()]
    if not skills_list:
        raise HTTPException(status_code=400, detail="At least one valid skill is required.")

    # Validate and handle avatar URL
    avatar_url = profile.avatar_url.strip() if profile.avatar_url else ""
    is_default = False

    if not avatar_url or not is_valid_url(avatar_url):
        # Generate a high-quality UI Avatar with user's name
        encoded_name = urllib.parse.quote_plus(profile.name)
        avatar_url = f"https://ui-avatars.com/api/?name={encoded_name}&background=6366f1&color=ffffff&size=150&bold=true"
        is_default = True

    # Process and sanitize social links
    sanitized_socials = {}
    if profile.social_links:
        for platform, url in profile.social_links.dict().items():
            if url and url.strip():
                url_str = url.strip()
                # If they just entered a handle (e.g. "john_doe"), construct the URL for them
                if not is_valid_url(url_str):
                    if platform == 'github':
                        url_str = f"https://github.com/{url_str}"
                    elif platform == 'linkedin':
                        # If it doesn't look like a full linkedin URL, let's treat it as a profile path
                        url_str = f"https://linkedin.com/in/{url_str}"
                    elif platform == 'twitter':
                        url_str = f"https://twitter.com/{url_str}"
                    elif platform == 'instagram':
                        url_str = f"https://instagram.com/{url_str}"
                    elif platform == 'website':
                        # Default to http:// for website if no scheme
                        url_str = f"http://{url_str}"
                
                # Double check if it's a valid URL now
                if is_valid_url(url_str):
                    sanitized_socials[platform] = url_str

    return ProfileResponse(
        name=profile.name,
        bio=profile.bio,
        avatar_url=avatar_url,
        skills=skills_list,
        social_links=sanitized_socials,
        is_default_avatar=is_default
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True)
