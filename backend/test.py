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

def register():
    register_response =send_request("POST", url, "api/user/register", {
        "first_name": "John",
        "last_name": "Doe",
        "email": email,
        "password": password})

    print(register_response.status_code, register_response.text," // REGISTER")
    return register_response

def login():
    global jwt
    login_response =send_request("POST", url, "api/user/login", {
        "email": email,
        "password": password})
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

register()
login()
get_me()
delete_user()

print("----------CREATION AND DELETION TEST END----------")

register()
register()
delete_user()

print("----------DUPLICATE REGISTRATION TEST END----------")

