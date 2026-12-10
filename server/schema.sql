-- Harta: satu pengguna. Dijalankan sekali sahaja.
create database if not exists harta character set utf8mb4 collate utf8mb4_unicode_ci;
use harta;

create table if not exists accounts (
  id          varchar(40)  not null primary key,
  name        varchar(80)  not null,
  category    enum('retirement','fund','cash','debt') not null,
  liquid      tinyint(1)   not null default 0,
  zakat       tinyint(1)   not null default 1,
  performance tinyint(1)   null,
  bucket      varchar(20)  null,
  archived_at char(7)      null,
  created_at  datetime     not null default current_timestamp
) engine = innodb;

create table if not exists balances (
  account_id varchar(40)   not null,
  `month`    char(7)       not null,
  amount     decimal(15,2) not null,
  contribution decimal(15,2) not null default 0,
  withdrawal decimal(15,2) not null default 0,
  primary key (account_id, `month`),
  constraint fk_balances_account foreign key (account_id)
    references accounts (id) on delete cascade
) engine = innodb;

create table if not exists transactions (
  id            varchar(40)   not null primary key,
  occurred_on   date          not null,
  kind          enum('income','expense','transfer') not null,
  amount        decimal(15,2) not null,
  account_id    varchar(40)   null,
  to_account_id varchar(40)   null,
  category      varchar(40)   null,
  note          varchar(200)  not null default '',
  relief        varchar(40)   null,
  index idx_transactions_date (occurred_on)
) engine = innodb;

create table if not exists budgets (
  `month`  char(7)       not null,
  category varchar(40)   not null,
  amount   decimal(15,2) not null,
  primary key (`month`, category)
) engine = innodb;

create table if not exists bills (
  id      varchar(40)   not null primary key,
  name    varchar(80)   not null,
  amount  decimal(15,2) not null,
  due_day tinyint       not null
) engine = innodb;

create table if not exists bill_payments (
  bill_id varchar(40) not null,
  `month` char(7)     not null,
  primary key (bill_id, `month`),
  constraint fk_payments_bill foreign key (bill_id)
    references bills (id) on delete cascade
) engine = innodb;

create table if not exists pots (
  id         varchar(40)   not null primary key,
  name       varchar(80)   not null,
  target     decimal(15,2) not null,
  sort_order int           not null
) engine = innodb;

create table if not exists fund_prices (
  code       varchar(20)   not null primary key,
  name       varchar(120)  not null,
  nav        decimal(12,4) not null,
  price_date date          not null,
  change_pct decimal(8,4)  null,
  yield_pct  decimal(8,4)  null,
  fetched_at datetime      not null default current_timestamp
) engine = innodb;

create table if not exists gold_prices (
  price_date     date          not null primary key,
  price_per_gram decimal(10,2) not null,
  fetched_at     datetime      not null default current_timestamp
) engine = innodb;

create table if not exists goals (
  id          varchar(40)   not null primary key,
  name        varchar(80)   not null,
  target      decimal(15,2) not null,
  target_date date          null
) engine = innodb;

create table if not exists settings (
  id              tinyint      not null primary key,
  gold_per_gram   decimal(10,2) null,
  gold_fetched_at datetime     null,
  monthly_spend   decimal(15,2) not null default 0,
  haul_start      date          null,
  last_export_at  datetime      null,
  rev             int          not null default 0
) engine = innodb;

insert ignore into settings (id) values (1);
