IF OBJECT_ID('dbo.HealthTrackUsers', 'U') IS NULL
CREATE TABLE dbo.HealthTrackUsers (
    UserId int IDENTITY PRIMARY KEY,
    Email nvarchar(254) COLLATE Latin1_General_100_BIN2 NOT NULL UNIQUE,
    PasswordHash varchar(255) NOT NULL,
    CreatedAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME(),
    FailedAttempts int NOT NULL DEFAULT 0,
    RetryAfter datetime2 NULL
);

IF OBJECT_ID('dbo.HealthTrackSessions', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.HealthTrackSessions (
        TokenHash binary(32) PRIMARY KEY,
        UserId int NOT NULL REFERENCES dbo.HealthTrackUsers(UserId) ON DELETE CASCADE,
        ExpiresAt datetime2 NOT NULL
    );
    CREATE INDEX IX_HealthTrackSessions_Expiry ON dbo.HealthTrackSessions(ExpiresAt);
END;

IF OBJECT_ID('dbo.HealthTrackProfiles', 'U') IS NULL
CREATE TABLE dbo.HealthTrackProfiles (
    UserId int PRIMARY KEY REFERENCES dbo.HealthTrackUsers(UserId) ON DELETE CASCADE,
    FullName nvarchar(100) NOT NULL,
    Age tinyint NOT NULL CHECK (Age BETWEEN 1 AND 100),
    Gender nvarchar(32) NOT NULL,
    WeightKg float NOT NULL CHECK (WeightKg BETWEEN 1 AND 200),
    HeightCm float NOT NULL CHECK (HeightCm BETWEEN 30 AND 250),
    Activity nvarchar(32) NOT NULL
);
