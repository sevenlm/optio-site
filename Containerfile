# Lancer d’abord npm run fiches et npm run site : technologies/, tendances/ et les pages du cabinet sont générés, pas versionnés.
FROM docker.io/library/busybox:musl
COPY *.html fiches.css robots.txt sitemap.xml /www/
COPY technologies/ /www/technologies/
COPY tendances/ /www/tendances/
COPY offres/ /www/offres/
COPY assets/ /www/assets/
COPY fonts/ /www/fonts/
COPY img/ /www/img/
COPY js/ /www/js/
COPY data/*.json /www/data/
EXPOSE 8080
USER 65534
CMD ["httpd", "-f", "-p", "8080", "-h", "/www"]
