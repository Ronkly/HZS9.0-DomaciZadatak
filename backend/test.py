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

print("----------CREATION AND DELETION TEST START----------")
register()
login()
get_me()
delete_user()
print("----------CREATION AND DELETION TEST END----------\n\n")

print("----------BAD EMAIL REGISTRATION TEST START----------")
register(os.urandom(8).hex(), os.urandom(32).hex())
print("----------BAD EMAIL REGISTRATION TEST END----------\n\n")

print("----------DUPLICATE REGISTRATION TEST START----------")
register()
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

print("----------ITEM CREATION TEST START----------")
create_item()
print("----------ITEM CREATION TEST END----------\n\n")

print("----------ITEM UPDATE TEST START----------")
update_item(1)
print("----------ITEM UPDATE TEST END----------\n\n")

print("----------ITEM GET TEST START----------")
resp = get_item(1)
print("Price changed after update: ", resp.json()["price"]==50)
print("----------ITEM GET TEST END----------\n\n")

print("----------ITEM DELETE TEST START----------")
delete_item(1)
get_item(1)
print("----------ITEM DELETE TEST END----------\n\n")
