##
## EPITECH PROJECT, 2024
## nm-objdump
## File description:
## Builds my_nm and my_objdump, runs the tests, builds the web demo.
## The subject asks for the rules nm, objdump, all, re, clean and fclean.
##

CC			?=	cc
CFLAGS		+=	-std=c11 -Wall -Wextra -Wpedantic -Wshadow -Wformat=2 -O2
CPPFLAGS	+=	-Icommon/include -Inm/include -Iobjdump/include

COMMON_SRC	=	common/src/byte_order.c			\
				common/src/elf_reader.c			\
				common/src/elf_sections.c		\
				common/src/elf_symbols.c		\
				common/src/file_buffer.c		\
				common/src/archive.c

NM_SRC		=	nm/src/nm.c						\
				nm/src/symbol_type.c			\
				nm/src/symbol_list.c

OBJDUMP_SRC	=	objdump/src/options.c			\
				objdump/src/objdump.c			\
				objdump/src/machine.c			\
				objdump/src/file_header.c		\
				objdump/src/section_contents.c

NM			=	my_nm
OBJDUMP		=	my_objdump
UNIT_TESTS	=	unit_tests
SANITIZE	=	-fsanitize=address,undefined -fno-sanitize-recover=all -g

all: nm objdump

nm: $(NM)

objdump: $(OBJDUMP)

$(NM): $(COMMON_SRC) $(NM_SRC) nm/src/main.c
	$(CC) $(CFLAGS) $(CPPFLAGS) -o $@ $^

$(OBJDUMP): $(COMMON_SRC) $(OBJDUMP_SRC) objdump/src/main.c
	$(CC) $(CFLAGS) $(CPPFLAGS) -o $@ $^

$(UNIT_TESTS): $(COMMON_SRC) $(NM_SRC) $(OBJDUMP_SRC) $(wildcard tests/unit/*.c)
	$(CC) $(CFLAGS) $(CPPFLAGS) --coverage -o $@ $^ -lcriterion

unit: $(UNIT_TESTS)
	./$(UNIT_TESTS)

golden: all
	sh tests/run_golden.sh ./$(NM) ./$(OBJDUMP)

robustness:
	$(CC) $(CFLAGS) $(CPPFLAGS) $(SANITIZE) -o robustness_tests \
		$(COMMON_SRC) $(NM_SRC) $(OBJDUMP_SRC) tests/robustness/robustness.c
	./robustness_tests tests/fixtures/bin/*

tests_run: unit golden robustness

web:
	$(MAKE) -C web

clean:
	rm -f *.gcda *.gcno

fclean: clean
	rm -f $(NM) $(OBJDUMP) $(UNIT_TESTS) robustness_tests

re: fclean all

.PHONY: all nm objdump unit golden robustness tests_run web clean fclean re
