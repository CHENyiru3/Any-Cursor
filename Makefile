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
		rm -rf "/Applications/Cat Cursor.app"; \
		cp -R "dist/Cat Cursor.app" "/Applications/Cat Cursor.app"; \
		echo "Installed to /Applications/Cat Cursor.app"; \
	else \
		mkdir -p "$$HOME/Applications"; \
		rm -rf "$$HOME/Applications/Cat Cursor.app"; \
		cp -R "dist/Cat Cursor.app" "$$HOME/Applications/Cat Cursor.app"; \
		echo "Installed to $$HOME/Applications/Cat Cursor.app"; \
	fi

run: app
	open "dist/Cat Cursor.app"

clean:
	swift package clean
	rm -rf dist .build
