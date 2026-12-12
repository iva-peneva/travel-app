from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class VisitIn(BaseModel):
    """What the frontend sends when creating or updating a visit."""

    country_code: str = Field(pattern=r"^[A-Za-z]{2}$", description="ISO alpha-2, e.g. FR")
    city: str | None = Field(default=None, max_length=200)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    start_date: date
    end_date: date | None = Field(default=None, description="Defaults to start_date")
    notes: str | None = Field(default=None, max_length=2000)

    @field_validator("country_code")
    @classmethod
    def upper_code(cls, v: str) -> str:
        return v.upper()

    @field_validator("city", "notes")
    @classmethod
    def blank_to_none(cls, v: str | None) -> str | None:
        if v is None:
            return None
        v = v.strip()
        return v or None

    @model_validator(mode="after")
    def check_dates(self):
        if self.end_date is None:
            self.end_date = self.start_date
        if self.end_date < self.start_date:
            raise ValueError("end_date must be on or after start_date")
        return self


class VisitOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    country_code: str
    city: str | None
    latitude: float | None
    longitude: float | None
    start_date: date
    end_date: date
    notes: str | None
    created_at: datetime | None
    updated_at: datetime | None


class City(BaseModel):
    name: str
    country_code: str
    latitude: float
    longitude: float
    population: int


class AppInfo(BaseModel):
    version: str
    hostname: str
