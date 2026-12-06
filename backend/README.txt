DICTIONARY
requirejwt = requires bearer jwt token authorization header

Backend handles requests only on specific routes to make proxy (like nginx) handle different frontend and backend *services*

Routes the backend handles:
    /api/*              // for api endpoints
    /file/*             // for downloading files


Api endpoints backend implements:
    POST /api/user/login
        <-json keys: email:str, password:str
        ->json keys: success:bool, jwt_token:str

    POST /api/user/register //create
        <-json keys: first_name:str, last_name:str, email:str, password:str
        ->json keys: success:bool

    GET /api/user/me       //read  && requirejwt
        <-empty json //{}
        ->json keys: first_name:str, last_name:str, email:str

    PUT /api/user/edit     //update && requirejwt
        <-json keys: first_name:str, last_name:str, email:str, password:str
        ->json keys: success:bool

    DELETE /api/user/delete   //delete && requirejwt
            <-empty json //{}
            ->json keys: success:bool
