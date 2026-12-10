-- Upgrade an existing Harta database to add the withdrawal column.
-- Fresh installs already have this column via server/schema.sql.
-- Run once only: a second run fails with "duplicate column". No "if not exists" so MySQL 8 accepts it.
alter table balances add column withdrawal decimal(15,2) not null default 0;
