##
## Web demo: compiles my_nm and my_objdump to WebAssembly (Emscripten in
## Docker, no local install), copies the sample files, builds the site.
##

EMSDK_IMAGE	=	emscripten/emsdk:7.0.1
WASM_FLAGS	=	-O2 -std=c11 -sMODULARIZE=1 -sEXPORT_ES6=1 -sINVOKE_RUN=0 \
				-sEXIT_RUNTIME=1 -sFORCE_FILESYSTEM=1 -sALLOW_MEMORY_GROWTH=1 \
				-sDYNAMIC_EXECUTION=0 -sENVIRONMENT=web,node \
				-sEXPORTED_RUNTIME_METHODS=callMain,FS \
				-sINCOMING_MODULE_JS_API=print,printErr,onExit,wasmBinary
SAMPLES		=	hello hello32 hello_stripped greet.o symbols.o libgreet.so \
				libgreet.a notes.txt truncated_sections

all: build

wasm:
	mkdir -p src/wasm
	docker run --rm -v "$(CURDIR)/..":/src -w /src $(EMSDK_IMAGE) sh -c '\
		for tool in nm objdump; do \
			emcc $(WASM_FLAGS) -sEXPORT_NAME=create_$$tool \
				-Icommon/include -I$$tool/include \
				common/src/*.c $$tool/src/*.c -o web/src/wasm/my_$$tool.mjs; \
		done'

samples:
	mkdir -p public/samples
	cd ../tests/fixtures/bin && cp $(SAMPLES) ../../../web/public/samples/
	cp ../tests/fixtures/src/hello.c ../tests/fixtures/src/greet.c ../tests/fixtures/src/symbols.c public/samples/

node_modules: package.json
	npm install
	touch node_modules

build: wasm samples node_modules
	npm run build

test: wasm samples node_modules
	npm run typecheck
	npm test
	npx playwright install --with-deps chromium
	npm run build
	npm run test:e2e

.PHONY: all wasm samples build test
