DICTIONARY:
    requirejwt = requires bearer jwt token authorization header

DataBase scheme:
    user: id,first_name,last_name, email, password_hash
    item: item_id, name, price, photo_path
    basket: item_id, user_id
    order: order_id, user_id, date // in sql there is specified type for dates as i remember

Meta:
    Backend handles requests only on specific routes to make proxy (like nginx) handle different frontend and backend *services*
    On the service start, the database with admin user is created. Credentials are admin@email.com ; admin
                                                                                      ^                ^
                                                                                     email            password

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
