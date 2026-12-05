Backend handles requests only on specific routes to make proxy (like nginx) handle different frontend and backend *services*

Routes the backend handles:
    /api/*              // for api endpoints
    /file/*             // for downloading files


Api endpoints backend implements:
    /api/user/login
        <-json keys: email:str, password:str
        ->json keys: success:bool, jwt_token:str

    /api/user/register //create
        <-json keys: first_name:str, last_name:str, email:str, password:str
        ->json keys: success:bool

    /api/user/me       //read  && requires bearer jwt token authorization header
        <-empty json //{}
        ->json keys: first_name:str, last_name:str, email:str

    /api/user/edit     //update && requires bearer jwt token authorization header
        <-json keys: first_name:str, last_name:str, email:str, password:str
        ->json keys: success:bool

    /api/user/delete   //delete && requires bearer jwt token authorization header
            <-empty json //{}
            ->json keys: success:bool
