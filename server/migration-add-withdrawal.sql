-- Upgrade an existing Harta database to add the withdrawal column.
-- Fresh installs already have this column via server/schema.sql.
alter table balances add column if not exists withdrawal decimal(15,2) not null default 0;
