
    
    

select
    date_key as unique_field,
    count(*) as n_records

from RETAIL_DW.ANALYTICS_ANALYTICS.dim_date
where date_key is not null
group by date_key
having count(*) > 1


