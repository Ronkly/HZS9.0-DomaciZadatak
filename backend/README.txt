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
        ->json keys: first_name:str, last_name:str, email:str, admin:bool

    PUT    /api/user/edit     //update && requirejwt
        <-json keys: first_name:str, last_name:str, email:str
        ->json keys: success:bool

    PUT    /api/user/passedit //update && requirejwt
        <-json keys: old_password:str, new_password:str
        ->json keys: success:bool

    DELETE /api/user/delete   //delete && requirejwt
        <-empty json //{}
        ->json keys: success:bool

    //shop items crud




    POST   /api/admin/item/create //requireadmin
        <-json keys: name:str, price:int, photo_path:str
        ->json keys: success:bool, item_id:int

    PUT    /api/admin/item/update //requireadmin
        <-json keys: item_id: int, name:str, price:int, photo_path:str
        ->json keys: success:bool

    DELETE /api/admin/item/delete //requireadmin

    POST   /api/admin/upload //requireadmin
        <-multipart/form-data: file=<image file>
        ->json keys: success:bool, filename:str
        // Accepts .gif, .jpeg, .jpg, .png, and .webp files; request size is limited to 90 MB.
        // The returned filename can be sent as photo_path (or /api/static/uploads/<filename>) when creating or updating an item.

    GET    /api/static/uploads/{photo_name}
        <-anything
        ->multipart/form-data: file=<image file>
        

    GET    /api/item/read   
        <-json keys: item_id:int
        ->json keys: name:str, price:float, photo_path:str

    GET    /api/item/list
        ->json keys: items:[{item_id:int, name:str, price:float, photo_path:str}]

    GET    /api/basket/read //requirejwt
        ->json keys: items:[{item_id:int, name:str, price:float, photo_path:str}], item_count:int, total_price:float
        // item_count includes every basket entry, including repeated products.
        // total_price is the sum of current database prices for all basket entries.

    POST   /api/basket/add //requirejwt
        <-json keys: item_id:int
        ->json keys: success:bool

    DELETE /api/basket/remove //requirejwt
        <-json keys: item_id:int
        ->json keys: success:bool

    POST   /api/payment/create-checkout-session //requirejwt
        ->json keys: success:bool, checkout_url:str
        // No request body required. Uses FRONTEND_URL from backend config to build Stripe return URLs.
        // Uses the authenticated user's basket and item prices from the database.
        // Charges in RSD; Stripe converts funds to the account's settlement currency.

    POST   /api/payment/verify-checkout-session //requirejwt
        <-json keys: session_id:str, user_address*:str
        ->json keys: success:bool, payment_status:str, basket_cleared:bool
        // Verifies payment with Stripe and clears only the unchanged basket snapshot.


DataBase scheme:
    user: id,first_name,last_name, email, password_hash
    item: item_id, name, price, photo_path
    basket: item_id, user_id
    order: order_id, user_id, date // in sql there is specified type for dates as i remember

Put STRIPE_SECRET_KEY and FRONTEND_URL in the local config.py file and never commit that file.
FRONTEND_URL must be the frontend's HTTP(S) origin, e.g. http://localhost:5173.
The backend constructs Stripe return URLs from FRONTEND_URL. Checkout session
creation does not confirm payment or create an order. The success return is
verified against Stripe before clearing the unchanged basket snapshot; use a
Stripe webhook before fulfilling orders.