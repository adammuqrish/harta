-- Harta: jalankan sekali pada pangkalan data sedia ada.
-- Pemasangan baharu tak perlu: server/schema.sql dah ada jadual ini.
create table if not exists gold_prices (
  price_date     date          not null primary key,
  price_per_gram decimal(10,2) not null,
  fetched_at     datetime      not null default current_timestamp
) engine = innodb;
