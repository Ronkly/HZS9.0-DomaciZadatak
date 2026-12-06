import unittest
from types import SimpleNamespace
from unittest.mock import patch

import stripe_service


class StripeCheckoutTests(unittest.TestCase):
    @patch.object(
        stripe_service.config,
        "STRIPE_SECRET_KEY",
        "sk_test_placeholder",
        create=True
    )
    @patch("stripe_service.stripe.checkout.Session.create")
    def test_checkout_uses_database_product_and_client_return_urls(
        self,
        create_session,
        _secret_key
    ):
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
            customer_email="buyer@example.com",
            success_url="http://localhost:5173/?payment=success",
            cancel_url="http://localhost:5173/?payment=cancelled"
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
            success_url="http://localhost:5173/?payment=success",
            cancel_url="http://localhost:5173/?payment=cancelled"
        )

    @patch.object(
        stripe_service.config,
        "STRIPE_SECRET_KEY",
        "",
        create=True
    )
    def test_missing_secret_key_is_reported(self, _secret_key):
        with self.assertRaises(stripe_service.StripeConfigurationError):
            stripe_service.create_checkout_session(
                [],
                42,
                "buyer@example.com",
                "http://localhost:5173/?payment=success",
                "http://localhost:5173/?payment=cancelled"
            )

    @patch.object(
        stripe_service.config,
        "STRIPE_SECRET_KEY",
        "sk_test_placeholder",
        create=True
    )
    def test_zero_price_is_rejected(self, _secret_key):
        basket = [
            SimpleNamespace(
                item=SimpleNamespace(name="Free item", price=0)
            )
        ]

        with self.assertRaisesRegex(ValueError, "greater than zero"):
            stripe_service.create_checkout_session(
                basket_entries=basket,
                user_id=42,
                customer_email="buyer@example.com",
                success_url="http://localhost:5173/?payment=success",
                cancel_url="http://localhost:5173/?payment=cancelled"
            )


if __name__ == "__main__":
    unittest.main()
