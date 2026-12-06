import os
from decimal import Decimal, ROUND_HALF_UP

import stripe


class StripeConfigurationError(RuntimeError):
    pass


class StripeCheckoutError(RuntimeError):
    pass


def create_checkout_session(basket_entries, user_id, customer_email):
    secret_key = os.environ.get("STRIPE_SECRET_KEY")
    if not secret_key:
        raise StripeConfigurationError(
            "STRIPE_SECRET_KEY environment variable is required"
        )

    line_items = []
    for entry in basket_entries:
        item = entry.item
        price = Decimal(str(item.price))
        if not price.is_finite() or price <= 0:
            raise ValueError("Basket item prices must be greater than zero")

        unit_amount = int(
            (price * 100).quantize(
                Decimal("1"),
                rounding=ROUND_HALF_UP
            )
        )

        if unit_amount <= 0:
            raise ValueError("Basket item prices must be greater than zero")

        line_items.append({
            "price_data": {
                "currency": "eur",
                "product_data": {
                    "name": item.name
                },
                "unit_amount": unit_amount
            },
            "quantity": 1
        })

    frontend_url = os.environ.get(
        "FRONTEND_URL",
        "http://localhost:5173"
    ).rstrip("/")

    stripe.api_key = secret_key
    try:
        return stripe.checkout.Session.create(
            mode="payment",
            line_items=line_items,
            client_reference_id=str(user_id),
            customer_email=customer_email,
            metadata={"user_id": str(user_id)},
            success_url=(
                f"{frontend_url}/?payment=success"
                "&session_id={CHECKOUT_SESSION_ID}"
            ),
            cancel_url=f"{frontend_url}/?payment=cancelled"
        )
    except stripe.StripeError as error:
        raise StripeCheckoutError(
            "Stripe could not create a checkout session"
        ) from error
