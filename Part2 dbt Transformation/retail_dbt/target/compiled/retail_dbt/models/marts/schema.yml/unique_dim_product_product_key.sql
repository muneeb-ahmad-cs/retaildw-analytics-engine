
    
    

select
    product_key as unique_field,
    count(*) as n_records

from RETAIL_DW.ANALYTICS_ANALYTICS.dim_product
where product_key is not null
group by product_key
having count(*) > 1


