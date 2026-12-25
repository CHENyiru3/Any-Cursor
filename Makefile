.PHONY: all build app dmg install run clean

all: app

build:
	swift build -c release

app:
	chmod +x Scripts/build_app.sh
	./Scripts/build_app.sh

dmg:
	chmod +x Scripts/build_app.sh
	BUILD_DMG=1 ./Scripts/build_app.sh

install: app
	@if [ -w "/Applications" ]; then \
		rm -rf "/Applications/Any-Cursor.app"; \
		cp -R "dist/Any-Cursor.app" "/Applications/Any-Cursor.app"; \
		echo "Installed to /Applications/Any-Cursor.app"; \
	else \
		mkdir -p "$$HOME/Applications"; \
		rm -rf "$$HOME/Applications/Any-Cursor.app"; \
		cp -R "dist/Any-Cursor.app" "$$HOME/Applications/Any-Cursor.app"; \
		echo "Installed to $$HOME/Applications/Any-Cursor.app"; \
	fi

run: app
	open "dist/Any-Cursor.app"

clean:
	swift package clean
	rm -rf dist .build
