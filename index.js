const express = require('express') ;
const app = express() ;

const port = 5000 ;
app.listen(port,function(err){
    if(err){
        console.log(`Error in running : ${err}`) ;
    }
    console.log(`Server is running on port : ${port}`) ;
}) ;