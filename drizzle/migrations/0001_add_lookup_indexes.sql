create index expenses_project_org_idx on public.expenses(project_id, org_id);
create index dataset_rows_dataset_org_idx on public.dataset_rows(dataset_id, org_id);
create index indicator_readings_indicator_org_idx on public.indicator_readings(indicator_id, org_id);
create index indicators_dataset_org_idx on public.indicators(dataset_id, org_id);