CREATE TABLE IF NOT EXISTS entries (
  date TEXT NOT NULL,
  position INTEGER NOT NULL,
  text TEXT NOT NULL,
  PRIMARY KEY (date, position)
);
