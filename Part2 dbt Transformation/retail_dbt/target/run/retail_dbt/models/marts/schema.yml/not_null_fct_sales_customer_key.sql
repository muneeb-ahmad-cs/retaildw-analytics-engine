
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
    
  
    
    



select customer_key
from RETAIL_DW.ANALYTICS_ANALYTICS.fct_sales
where customer_key is null



  
  
      
    ) dbt_internal_test