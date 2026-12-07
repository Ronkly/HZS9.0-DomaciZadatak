import requests
import os

def send_request(method, url, endpoint, data=None, headers=None):
    if headers is None:
        headers = {}

    if data is not None:
        headers["Content-Type"] = "application/json"

    response = requests.request(
        method,
        url + endpoint,
        json=data,
        headers=headers
    )
    return response

global jwt, url, email, password
jwt      = ''
url      = "http://127.0.0.1:5000/"
email    = 'm'+os.urandom(8).hex()+"@gmail.com"
password = os.urandom(32).hex()
password_to_switch = os.urandom(32).hex()

def register(lemail:str=None,lpassword:str=None):
    register_response =send_request("POST", url, "api/user/register", {
        "first_name": "Dill",
        "last_name": "Doe",
        "email": email if not lemail else lemail,
        "password": password if not lpassword else lpassword})

    print(register_response.status_code, register_response.text," // REGISTER")
    return register_response

def login(lemail:str=None,lpassword:str=None):
    global jwt
    login_response =send_request("POST", url, "api/user/login", {
        "email": email if not lemail else lemail,
        "password": password if not lpassword else lpassword})
    
    jwt = login_response.json().get("jwt_token")
    print(login_response.status_code, login_response.text, " // LOGIN")
    return login_response

def get_me():
    read_response =send_request("GET", url, "api/user/me", {}, {"Authorization": f"Bearer {jwt}"})
    print(read_response.status_code, read_response.text, " // READ")
    return read_response

def delete_user():
    delete_response =send_request("DELETE", url, "api/user/delete", {}, {"Authorization": f"Bearer {jwt}"})
    print(delete_response.status_code, delete_response.text, " // DELETE")
    return delete_response

def edit_password(password:str,new_password:str):
    edit_response =send_request("PUT", url, "api/user/passedit", {
        "old_password": password,
        "new_password": new_password}, {"Authorization": f"Bearer {jwt}"})
    print(edit_response.status_code, edit_response.text, " // EDIT PASSWORD")
    return edit_response

def edit_user(first_name:str,last_name:str,email:str):
    edit_response =send_request("PUT", url, "api/user/edit", {
        "first_name": first_name,
        "last_name": last_name,
        "email": email}, {"Authorization": f"Bearer {jwt}"})
    print(edit_response.status_code, edit_response.text, " // EDIT USER")
    return edit_response

print("----------CREATION AND DELETION TEST START----------")
register()
login()
get_me()
#delete_user()
print("----------CREATION AND DELETION TEST END----------\n\n")

print("----------BAD EMAIL REGISTRATION TEST START----------")
register(os.urandom(8).hex(), os.urandom(32).hex())
print("----------BAD EMAIL REGISTRATION TEST END----------\n\n")

print("----------BAD PASSWORD EDIT TEST START----------")
edit_password(os.urandom(32).hex(), os.urandom(32).hex())
print("----------BAD PASSWORD EDIT TEST END----------\n\n")

print("----------PASSWORD EDIT TEST START----------")
edit_password(password, password_to_switch)
print("----------PASSWORD EDIT TEST END----------\n\n")

print("----------EDIT USER TEST START----------")
edit_user("John", "Doe", email)
get_me()
print(f"Shoulde be John Doe {email}")
print("----------EDIT USER TEST END----------\n\n")

print("----------DUPLICATE REGISTRATION TEST START----------")
register()
delete_user()
print("----------DUPLICATE REGISTRATION TEST END----------\n\n")

print("----------ADMIN LOGIN TEST START----------")
login("admin@email.com", "admin") #jwt now is for admin
print("----------ADMIN LOGIN TEST END----------\n\n")

print('\n\n\n\n')
print("------------------------------USER TESTING FINISHED------------------------------")
print("\n\n\n\n")


def create_item(name:str="marathon tshirt", price:float=19.99,photo_path:str="static/images/marathon_tshirt.jpg"):
    global jwt
    create_response = send_request(
        "POST",
        url,
        "api/admin/item/create",
        {
            "name": name,
            "price": price,
            "photo_path": photo_path
        },
        {"Authorization": f"Bearer {jwt}"}
    )
    print(create_response.status_code, create_response.text, " // CREATE ITEM")
    return create_response

def update_item(item_id:int, name:str="marathon tshirt", price:float=50,photo_path:str="static/images/marathon_tshirt.jpg"):
    global jwt
    update_response = send_request(
        "PUT",
        url,
        "api/admin/item/update",
        {
            "item_id": item_id,
            "name": name,
            "price": price,
            "photo_path": photo_path
        },
        {"Authorization": f"Bearer {jwt}"}
    )
    print(update_response.status_code, update_response.text, " // UPDATE ITEM")
    return update_response

def get_item(item_id:int):
    global jwt
    get_response = send_request(
        "GET",
        url,
        f"api/item/read",
        {"item_id": item_id},
        {"Authorization": f"Bearer {jwt}"}
    )
    print(get_response.status_code, get_response.text, " // GET ITEM")
    return get_response

def delete_item(item_id:int):
    global jwt
    delete_response = send_request(
        "DELETE",
        url,
        "api/admin/item/delete",
        {"item_id": item_id},
        {"Authorization": f"Bearer {jwt}"}
    )
    print(delete_response.status_code, delete_response.text, " // DELETE ITEM")
    return delete_response

def list_items():
    global jwt
    list_response = send_request(
        "GET",
        url,
        "api/item/list",
        {},
        {"Authorization": f"Bearer {jwt}"}
    )
    print(list_response.status_code, list_response.text, " // LIST ITEMS")
    return list_response

def read_basket():
    global jwt
    basket_response = send_request(
        "GET",
        url,
        "api/basket/read",
        None,
        {"Authorization": f"Bearer {jwt}"}
    )
    print(basket_response.status_code, basket_response.text, " // READ BASKET")
    return basket_response

def add_basket_item(item_id:int):
    global jwt
    add_response = send_request(
        "POST",
        url,
        "api/basket/add",
        {"item_id": item_id},
        {"Authorization": f"Bearer {jwt}"}
    )
    print(add_response.status_code, add_response.text, " // ADD BASKET ITEM")
    return add_response

def remove_basket_item(item_id:int):
    global jwt
    remove_response = send_request(
        "DELETE",
        url,
        "api/basket/remove",
        {"item_id": item_id},
        {"Authorization": f"Bearer {jwt}"}
    )
    print(remove_response.status_code, remove_response.text, " // REMOVE BASKET ITEM")
    return remove_response

print("----------ITEM CREATION TEST START----------")
create_item()
print("----------ITEM CREATION TEST END----------\n\n")

items_response = list_items()
item_id = None
if items_response.status_code == 200:
    for item in reversed(items_response.json().get("items", [])):
        if item.get("name") == "marathon tshirt":
            item_id = item["item_id"]
            break

if item_id is None:
    print("Could not find created item for update and basket tests")
else:
    print("Created item ID:", item_id)

print("----------ITEM UPDATE TEST START----------")
if item_id is not None:
    update_item(item_id)
print("----------ITEM UPDATE TEST END----------\n\n")

print("----------ITEM GET TEST START----------")
resp = get_item(item_id) if item_id is not None else None
print("Price changed after update: ", resp is not None and resp.status_code == 200 and resp.json()["price"]==50)
print("----------ITEM GET TEST END----------\n\n")

if item_id is not None:
    print("----------BASKET TEST START----------")

    read_basket()

    print("Add valid item:")
    add_response = add_basket_item(item_id)
    print("Basket add succeeds: ", add_response.status_code == 201)

    basket_response = read_basket()
    basket_items = basket_response.json().get("items", []) if basket_response.status_code == 200 else []
    print("Basket contains added item: ", any(item["item_id"] == item_id for item in basket_items))

    duplicate_response = add_basket_item(item_id)
    print("Duplicate basket copy succeeds: ", duplicate_response.status_code == 201)

    basket_response = read_basket()
    basket_items = basket_response.json().get("items", []) if basket_response.status_code == 200 else []
    duplicate_count = sum(item["item_id"] == item_id for item in basket_items)
    print("Basket contains multiple copies: ", duplicate_count == 2)

    print("Remove valid item:")
    remove_response = remove_basket_item(item_id)
    print("Basket remove succeeds: ", remove_response.status_code == 200)

    basket_response = read_basket()
    basket_items = basket_response.json().get("items", []) if basket_response.status_code == 200 else []
    remaining_copy_count = sum(item["item_id"] == item_id for item in basket_items)
    print("One basket copy was removed: ", remaining_copy_count == 1)

    remove_response = remove_basket_item(item_id)
    print("Last basket copy was removed: ", remove_response.status_code == 200)

    basket_response = read_basket()
    basket_items = basket_response.json().get("items", []) if basket_response.status_code == 200 else []
    print("Basket item was removed: ", not any(item["item_id"] == item_id for item in basket_items))

    print("Invalid basket item ID:")
    invalid_add_response = add_basket_item(-1)
    print("Invalid add is rejected: ", invalid_add_response.status_code == 400)

    print("Missing basket item:")
    missing_add_response = add_basket_item(999999)
    print("Missing add item is rejected: ", missing_add_response.status_code == 404)

    print("Missing basket entry:")
    missing_remove_response = remove_basket_item(999999)
    print("Missing basket entry is rejected: ", missing_remove_response.status_code == 404)

    print("Unauthorized basket request:")
    admin_jwt = jwt
    jwt = ''
    unauthorized_response = read_basket()
    jwt = admin_jwt
    print("Unauthorized basket access is rejected: ", unauthorized_response.status_code == 401)

    print("----------BASKET TEST END----------\n\n")

print("----------ITEM DELETE TEST START----------")
if item_id is not None:
    delete_item(item_id)
    get_item(item_id)
print("----------ITEM DELETE TEST END----------\n\n")

def upload_file(file_path:str):
    global jwt
    with open(file_path, 'rb') as file:
        files = {'file': file}
        upload_response = requests.post(
            url + "api/admin/upload",
            files=files,
            headers={"Authorization": f"Bearer {jwt}"}
        )
    print(upload_response.status_code, upload_response.text, " // UPLOAD FILE")
    return upload_response

def get_uploaded_file(filename:str):
    global jwt
    get_response = requests.get(
        url + f"api/static/uploads/{filename}",
    )
    print(get_response.status_code, " // GET UPLOADED FILE")
    return get_response

print("----------FILE UOLOAD TEST START----------")
info = upload_file("plug/plug.jpg")
get_uploaded_file(info.json().get("filename"))
print("----------FILE UPLOAD TEST END----------\n\n")

def new_stripe_checkout_session():
    global jwt
     
    checkout_response = send_request(
        "POST",
        url,
        "/api/payment/create-checkout-session",
        {},
        {"Authorization": f"Bearer {jwt}"}
    )
    print(checkout_response.status_code, checkout_response.text, " // CREATE STRIPE CHECKOUT SESSION")
    return checkout_response

def stripe_verify_checkout_session(session_id:str):
    global jwt

    verify_response = send_request(
        "POST",
        url,
        "/api/payment/verify-checkout-session",
        {"session_id": session_id},
        {"Authorization": f"Bearer {jwt}"}
    )
    print(verify_response.status_code, verify_response.text, " // VERIFY STRIPE CHECKOUT SESSION")
    return verify_response

print("----------STRIPE AND TELEGRAM NOTIFICATION TEST START----------")
login("admin@email.com", "admin") #jwt now is for admin
r = upload_file("plug/plug.jpg")
r =create_item("marathon tshirt", 19.99, r.json().get("filename")).json()
for i in range(3):
    add_basket_item(r["item_id"])
r = new_stripe_checkout_session()
session_id = input("Input stripe session ID: ")
r = stripe_verify_checkout_session(session_id)
print("----------STRIPE AND TELEGRAM NOTIFICATION TEST END----------\n\n")