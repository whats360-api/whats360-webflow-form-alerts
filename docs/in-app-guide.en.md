# Whats360 Order Alerts: setup guide

## Connect your Webflow site

Open **Connect Webflow** and select the one site you manage. Webflow asks to read form and site data and to edit site data. Site write access is needed to register the form webhook. The app does not need a workspace-wide grant. If you cancel, no connection is created.

## Set up your sender

Open **Delivery settings**. Paste your own API token from the Whats360 Developers page and enter the device ID from Devices. This is not the device's phone number. Enter the destination number in international format, including + and the country code. Use a short template or add `{{form_name}}` to include the form name. Form answers are not included.

Save settings. Whats360 checks that the device belongs to your account and is connected. An invalid token or mismatched device is not saved. A saved token is not shown again. The status panel tells you when the device was last checked. Leave alerts disabled until the sender is ready. In the review environment, saving never sends a message.

## Check replies

Open **WhatsApp replies**. This review only shows the connection and empty state. It does not receive chats. The release must only show replies linked to alerts from this site.

## Turn off alerts or disconnect

Turn off alerts and save your settings, or use **Remove saved token** to clear the Whats360 token from this installation. To revoke Webflow access, open **Webflow connection** and select **Disconnect test site**. Remove an active test webhook first. Disconnecting does not disable or sign out of your Whats360 device.
