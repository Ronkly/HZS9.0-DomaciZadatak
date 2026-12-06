import os
import unittest
from types import SimpleNamespace
from unittest.mock import patch

import stripe_service


class StripeCheckoutTests(unittest.TestCase):
    @patch.dict(os.environ, {
        "STRIPE_SECRET_KEY": "sk_test_placeholder",
        "FRONTEND_URL": "https://shop.example"
    })
    @patch("stripe_service.stripe.checkout.Session.create")
    def test_checkout_uses_database_product_and_price(self, create_session):
        create_session.return_value = SimpleNamespace(
            url="https://checkout.example/session"
        )
        basket = [
            SimpleNamespace(
                item=SimpleNamespace(name="Shirt", price=19.99)
            )
        ]

        session = stripe_service.create_checkout_session(
            basket_entries=basket,
            user_id=42,
            customer_email="buyer@example.com"
        )

        self.assertEqual(session.url, "https://checkout.example/session")
        create_session.assert_called_once_with(
            mode="payment",
            line_items=[{
                "price_data": {
                    "currency": "eur",
                    "product_data": {"name": "Shirt"},
                    "unit_amount": 1999
                },
                "quantity": 1
            }],
            client_reference_id="42",
            customer_email="buyer@example.com",
            metadata={"user_id": "42"},
            success_url=(
                "https://shop.example/?payment=success"
                "&session_id={CHECKOUT_SESSION_ID}"
            ),
            cancel_url="https://shop.example/?payment=cancelled"
        )

    @patch.dict(os.environ, {}, clear=True)
    def test_missing_secret_key_is_reported(self):
        with self.assertRaises(stripe_service.StripeConfigurationError):
            stripe_service.create_checkout_session([], 42, "buyer@example.com")

    @patch.dict(os.environ, {"STRIPE_SECRET_KEY": "sk_test_placeholder"})
    def test_zero_price_is_rejected(self):
        basket = [
            SimpleNamespace(
                item=SimpleNamespace(name="Free item", price=0)
            )
        ]

        with self.assertRaisesRegex(ValueError, "greater than zero"):
            stripe_service.create_checkout_session(
                basket_entries=basket,
                user_id=42,
                customer_email="buyer@example.com"
            )


if __name__ == "__main__":
    unittest.main()
