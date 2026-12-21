FROM eclipse-mosquitto:2

COPY mosquitto.conf /mosquitto/config/mosquitto.conf
COPY acl /mosquitto/config/acl
COPY --chmod=0755 entrypoint.sh /usr/local/bin/fleet-entrypoint.sh

HEALTHCHECK --interval=5s --timeout=3s --retries=10 CMD nc -z 127.0.0.1 1883 || exit 1

ENTRYPOINT ["/usr/local/bin/fleet-entrypoint.sh"]
CMD ["/usr/sbin/mosquitto", "-c", "/mosquitto/config/mosquitto.conf"]
