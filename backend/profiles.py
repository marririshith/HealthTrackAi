FIELDS = ("name", "age", "gender", "weight", "height", "activity")
GENDERS = ("Female", "Male", "Non-binary", "Other", "Prefer not to say")
ACTIVITIES = ("", "Sedentary", "Lightly active", "Moderately active", "Very active", "Extremely active")


def valid_profile(data):
    if not isinstance(data, dict) or set(data) - set(FIELDS):
        return False
    name = data.get("name")
    if not isinstance(name, str) or not name.strip() or not name.isprintable():
        return False
    if len(name.encode("utf-16-le")) > 200:
        return False
    for field, low, high in (("age", 1, 100), ("weight", 1, 200), ("height", 30, 250)):
        value = data.get(field)
        if type(value) not in (int, float) or not low <= value <= high:
            return False
    return (type(data["age"]) is int and data.get("gender") in GENDERS
            and data.get("activity", "") in ACTIVITIES)


def read_profile(db, user_id):
    row = db.execute("""
        SELECT FullName, Age, Gender, WeightKg, HeightCm, Activity
        FROM dbo.HealthTrackProfiles WHERE UserId = ?
    """, user_id).fetchone()
    return dict(zip(FIELDS, row)) if row else None


def save_profile(db, user_id, profile):
    if profile is None:
        db.execute("DELETE FROM dbo.HealthTrackProfiles WHERE UserId = ?", user_id)
        return
    values = (profile["name"].strip(), profile["age"], profile["gender"],
              profile["weight"], profile["height"], profile.get("activity", ""))
    db.execute("""
        UPDATE dbo.HealthTrackProfiles WITH (UPDLOCK, SERIALIZABLE)
        SET FullName=?, Age=?, Gender=?, WeightKg=?, HeightCm=?, Activity=? WHERE UserId=?
    """, *values, user_id)
    if db.rowcount == 0:
        db.execute("""
            INSERT INTO dbo.HealthTrackProfiles (FullName, Age, Gender, WeightKg, HeightCm, Activity, UserId)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, *values, user_id)
