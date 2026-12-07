import hashlib
import os
from decimal import Decimal, ROUND_HALF_UP
from types import SimpleNamespace

import stripe

try:
    import config
except ImportError:
    config = SimpleNamespace(STRIPE_SECRET_KEY="")


class StripeConfigurationError(RuntimeError):
    pass


class StripeCheckoutError(RuntimeError):
    pass


def get_basket_signature(basket_entries):
    entry_ids = sorted(entry.id for entry in basket_entries)
    return hashlib.sha256(
        ",".join(str(entry_id) for entry_id in entry_ids).encode("ascii")
    ).hexdigest()


def retrieve_checkout_session(session_id):
    secret_key = (
        getattr(config, "STRIPE_SECRET_KEY", "")
        or os.environ.get("STRIPE_SECRET_KEY", "")
    )
    if not secret_key:
        raise StripeConfigurationError(
            "STRIPE_SECRET_KEY is required in config.py"
        )

    stripe.api_key = secret_key
    try:
        return stripe.checkout.Session.retrieve(session_id)
    except stripe.StripeError as error:
        raise StripeCheckoutError(
            "Stripe could not retrieve the checkout session"
        ) from error


def create_checkout_session(
    basket_entries,
    user_id,
    customer_email,
    success_url,
    cancel_url
):
    secret_key = (
        getattr(config, "STRIPE_SECRET_KEY", "")
        or os.environ.get("STRIPE_SECRET_KEY", "")
    )
    if not secret_key:
        raise StripeConfigurationError(
            "STRIPE_SECRET_KEY is required in config.py"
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
                "currency": "rsd",
                "product_data": {
                    "name": item.name
                },
                "unit_amount": unit_amount
            },
            "quantity": 1
        })

    stripe.api_key = secret_key
    try:
        return stripe.checkout.Session.create(
            mode="payment",
            line_items=line_items,
            client_reference_id=str(user_id),
            customer_email=customer_email,
            metadata={
                "user_id": str(user_id),
                "basket_signature": get_basket_signature(basket_entries),
            },
            success_url=success_url,
            cancel_url=cancel_url
        )
    except stripe.StripeError as error:
        raise StripeCheckoutError(
            "Stripe could not create a checkout session"
        ) from error
