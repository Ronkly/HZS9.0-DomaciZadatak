DICTIONARY:
    requirejwt   = requires bearer jwt token authorization header
    requireadmin = requires for authentified user to be an admin (always requirejwt)
    key*         = asterisk means the option(or the key) is optional


Meta:
    Backend handles requests only on specific routes to make proxy (like nginx) handle different frontend and backend *services*
    On the service start, the database with admin user is created. Credentials are admin@email.com ; admin
                                                                                      ^                ^
                                                                                     email            password 
    All information sent to API should be in json format, not in the URL arguments.


Routes the backend handles:
    /api/*              // for api endpoints
    /static/*           // for static files


Api endpoints backend implements:
    POST   /api/user/login
        <-json keys: email:str, password:str
        ->json keys: success:bool, jwt_token:str

    POST   /api/user/register //create
        <-json keys: first_name:str, last_name:str, email:str, password:str
        ->json keys: success:bool

    GET    /api/user/me       //read  && requirejwt
        <-empty json //{}
        ->json keys: first_name:str, last_name:str, email:str

    PUT    /api/user/edit     //update && requirejwt
        <-json keys: first_name:str, last_name:str, email:str, password:str
        ->json keys: success:bool

    DELETE /api/user/delete   //delete && requirejwt
        <-empty json //{}
        ->json keys: success:bool

    //shop items crud




    POST   /api/admin/item/create //requireadmin
        <-json keys: name:str, price:int, photo_path:str
        ->json keys: success:bool

    PUT    /api/admin/item/update //requireadmin
        <-json keys: name:str, price:int, photo_path:str
        ->json keys: success:bool

    DELETE /api/admin/item/delete //requireadmin

    GET    /api/item/read   
        <-json keys: item_id:int
        ->json keys: name:str, price:float, photo_path:str

    POST   /api/payment/create-checkout-session //requirejwt
        <-empty JSON object
        ->json keys: success:bool, checkout_url:str
        // Uses the authenticated user's basket and item prices from the database.
        // Requires STRIPE_SECRET_KEY in the backend environment.


DataBase scheme:
    user: id,first_name,last_name, email, password_hash
    item: item_id, name, price, photo_path
    basket: item_id, user_id
    order: order_id, user_id, date // in sql there is specified type for dates as i remember

For local Stripe testing, set STRIPE_SECRET_KEY to a test-mode secret key in
the backend process environment. Set FRONTEND_URL to the frontend origin when
it is not http://localhost:5173. Never commit secret keys. Checkout session
creation does not confirm payment or create an order; verify payment with a
Stripe webhook before fulfilling an order or clearing the basket.

PowerShell example (run the backend from the same terminal):
    $env:STRIPE_SECRET_KEY = "sk_test_your_rotated_key"
    $env:FRONTEND_URL = "http://localhost:5173"