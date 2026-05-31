from flask import Flask, jsonify, request, send_from_directory
import requests

app = Flask(__name__, static_folder=".", static_url_path="")

COUNTRIES_URL = "https://iptv-org.github.io/api/countries.json"
CHANNELS_URL = "https://iptv-org.github.io/api/channels.json"
STREAMS_URL = "https://iptv-org.github.io/api/streams.json"


def get_json(url):
    response = requests.get(url, timeout=20)
    response.raise_for_status()
    return response.json()


@app.route("/")
def index():
    return send_from_directory(".", "index.html")


@app.route("/api/channels")
def get_channels_by_country():
    country_name = request.args.get("country")

    if not country_name:
        return jsonify({"error": "Nedostaje parametar country"}), 400

    countries = get_json(COUNTRIES_URL)
    channels = get_json(CHANNELS_URL)
    streams = get_json(STREAMS_URL)

    # Nađi državu po imenu, npr. "China"
    selected_country = None

    for country in countries:
        if country["name"].lower() == country_name.lower():
            selected_country = country
            break

    if not selected_country:
        return jsonify({
            "country": country_name,
            "channels": [],
            "message": "Država nije pronađena"
        })

    country_code = selected_country["code"]

    # Streamovi po ID-u kanala
    streams_by_channel = {}

    for stream in streams:
        channel_id = stream.get("channel")
        stream_url = stream.get("url")

        if channel_id and stream_url:
            if channel_id not in streams_by_channel:
                streams_by_channel[channel_id] = stream_url

    result = []

    for channel in channels:
        if channel.get("country") == country_code:
            channel_id = channel.get("id")

            if channel_id in streams_by_channel:
                result.append({
                    "id": channel_id,
                    "name": channel.get("name"),
                    "logo": channel.get("logo"),
                    "url": streams_by_channel[channel_id]
                })

    return jsonify({
        "country": selected_country["name"],
        "country_code": country_code,
        "channels": result
    })


if __name__ == "__main__":
    app.run(debug=True)