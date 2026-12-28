-- Harta: jalankan sekali pada pangkalan data sedia ada.
-- Widen transactions.id for bill ids (bill-<36-char uuid>-YYYY-MM = 49 chars).
-- Pemasangan baharu tak perlu: server/schema.sql dah guna varchar(64).
alter table transactions modify column id varchar(64) not null;

-- Repair rows truncated by the old varchar(40) column, using bill_payments as source of truth.
-- left(..., 40) matches the old truncated id; occurred_on month picks the right payment.
-- The self-join guard skips a payment that already has a full-length row.
update transactions t
join bill_payments p
  on t.id = left(concat('bill-', p.bill_id, '-', p.month), 40)
 and date_format(t.occurred_on, '%Y-%m') = p.month
left join transactions existing
  on existing.id = concat('bill-', p.bill_id, '-', p.month)
set t.id = concat('bill-', p.bill_id, '-', p.month)
where t.id <> concat('bill-', p.bill_id, '-', p.month)
  and existing.id is null;
