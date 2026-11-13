-- Harta: satu pengguna. Dijalankan sekali sahaja.
create database if not exists harta character set utf8mb4 collate utf8mb4_unicode_ci;
use harta;

create table if not exists accounts (
  id          varchar(40)  not null primary key,
  name        varchar(80)  not null,
  category    enum('retirement','fund','cash','debt') not null,
  liquid      tinyint(1)   not null default 0,
  zakat       tinyint(1)   not null default 1,
  archived_at char(7)      null,
  created_at  datetime     not null default current_timestamp
) engine = innodb;

create table if not exists balances (
  account_id varchar(40)   not null,
  `month`    char(7)       not null,
  amount     decimal(15,2) not null,
  primary key (account_id, `month`),
  constraint fk_balances_account foreign key (account_id)
    references accounts (id) on delete cascade
) engine = innodb;

create table if not exists goals (
  id          varchar(40)   not null primary key,
  name        varchar(80)   not null,
  target      decimal(15,2) not null,
  target_date date          not null
) engine = innodb;

create table if not exists settings (
  id              tinyint      not null primary key,
  gold_per_gram   decimal(10,2) null,
  gold_fetched_at datetime     null,
  monthly_spend   decimal(15,2) not null default 0,
  haul_start      date          null,
  last_export_at  datetime      null
) engine = innodb;

insert ignore into settings (id) values (1);
