-- 静态内容库。位与爻从初爻到上爻，动爻位置采用 1 至 6。
PRAGMA user_version=1;
CREATE TABLE categories (
  id TEXT PRIMARY KEY, label TEXT NOT NULL UNIQUE
) STRICT;
CREATE TABLE questions (
  category TEXT REFERENCES categories(id), ordinal INTEGER NOT NULL, question TEXT NOT NULL,
  PRIMARY KEY(category, ordinal)
) STRICT;
CREATE TABLE trigrams (
  id INTEGER PRIMARY KEY CHECK (id BETWEEN 1 AND 8), name TEXT NOT NULL UNIQUE,
  api_number INTEGER NOT NULL UNIQUE, nature TEXT NOT NULL, element TEXT NOT NULL,
  bits TEXT NOT NULL UNIQUE CHECK(length(bits)=3)
) STRICT;
CREATE TABLE hexagrams (
  id INTEGER PRIMARY KEY CHECK (id BETWEEN 1 AND 64), name TEXT NOT NULL UNIQUE, symbol TEXT NOT NULL UNIQUE,
  lower_id INTEGER NOT NULL REFERENCES trigrams(id), upper_id INTEGER NOT NULL REFERENCES trigrams(id),
  bits TEXT NOT NULL UNIQUE CHECK(length(bits)=6), guaci TEXT NOT NULL, tuanci TEXT, xiangci TEXT NOT NULL,
  essence TEXT NOT NULL, energy TEXT NOT NULL, fortune TEXT NOT NULL, UNIQUE(lower_id,upper_id)
) STRICT;
CREATE TABLE lines (
  hex_id INTEGER REFERENCES hexagrams(id), position INTEGER CHECK (position BETWEEN 1 AND 6),
  yang INTEGER NOT NULL CHECK(yang IN (0,1)), label TEXT NOT NULL, yaoci TEXT NOT NULL, xiang TEXT NOT NULL,
  PRIMARY KEY(hex_id,position)
) STRICT;
CREATE TABLE special_lines (
  hex_id INTEGER PRIMARY KEY REFERENCES hexagrams(id), label TEXT NOT NULL, yaoci TEXT NOT NULL, xiang TEXT NOT NULL
) STRICT;
CREATE TABLE signals (
  hex_id INTEGER REFERENCES hexagrams(id), category TEXT REFERENCES categories(id), body TEXT NOT NULL,
  PRIMARY KEY(hex_id,category)
) STRICT;
CREATE TABLE openers (
  hex_id INTEGER REFERENCES hexagrams(id), ordinal INTEGER, tone TEXT NOT NULL, body TEXT NOT NULL,
  PRIMARY KEY(hex_id,ordinal)
) STRICT;
CREATE TABLE transitions (
  original_id INTEGER REFERENCES hexagrams(id), changed_id INTEGER REFERENCES hexagrams(id),
  nature TEXT NOT NULL, text_a TEXT NOT NULL, text_b TEXT NOT NULL, verdict TEXT NOT NULL, ai_hint TEXT NOT NULL,
  PRIMARY KEY(original_id,changed_id)
) STRICT;
CREATE TABLE transition_signals (
  original_id INTEGER, changed_id INTEGER, category TEXT REFERENCES categories(id), body TEXT NOT NULL,
  PRIMARY KEY(original_id,changed_id,category),
  FOREIGN KEY(original_id,changed_id) REFERENCES transitions(original_id,changed_id)
) STRICT;
CREATE TABLE casts (
  code TEXT PRIMARY KEY CHECK(length(code)=6 AND code NOT GLOB '*[^6789]*'),
  original_id INTEGER NOT NULL REFERENCES hexagrams(id), changed_id INTEGER REFERENCES hexagrams(id),
  moving_lines TEXT NOT NULL CHECK(json_valid(moving_lines)),
  moving_count INTEGER NOT NULL CHECK(moving_count=json_array_length(moving_lines)),
  CHECK((moving_count=0)=(changed_id IS NULL))
) STRICT;
CREATE INDEX cast_by_pair ON casts(original_id,changed_id);
CREATE TABLE question_profiles (
  source TEXT, category TEXT, profile TEXT, payload TEXT NOT NULL CHECK(json_valid(payload)),
  PRIMARY KEY(source,category,profile)
) STRICT;
CREATE TABLE readings (
  source TEXT, sample_key TEXT, original_id INTEGER NOT NULL REFERENCES hexagrams(id),
  changed_id INTEGER REFERENCES hexagrams(id), category TEXT NOT NULL,
  payload TEXT NOT NULL CHECK(json_valid(payload)), PRIMARY KEY(source,sample_key)
) STRICT;
CREATE TABLE reference (
  section TEXT, item_key TEXT, payload TEXT NOT NULL CHECK(json_valid(payload)), PRIMARY KEY(section,item_key)
) STRICT;
CREATE VIEW cast_lookup AS
SELECT c.code, a.name AS original_name, a.symbol AS original_symbol, b.name AS changed_name,
       b.symbol AS changed_symbol, c.moving_lines, c.moving_count, t.nature, t.text_a, t.text_b
FROM casts c JOIN hexagrams a ON c.original_id=a.id
LEFT JOIN hexagrams b ON c.changed_id=b.id
LEFT JOIN transitions t ON c.original_id=t.original_id AND c.changed_id=t.changed_id;
