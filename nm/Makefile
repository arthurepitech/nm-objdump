##
## EPITECH PROJECT, 2024
## my_nm
## File description:
## Makefile
##

NAME		=	my_nm
TEST_NAME	=	unit_tests

MAIN 		=	src/main.c

SRC			=	src/my_nm.c						\
				src/init_elf_file.c				\
				src/open_file.c					\
				src/get_file_memory.c			\
				src/get_file_stat.c				\
				src/process_elf_file.c			\
				src/is_elf_file.c				\
				src/handle_elf_32.c				\
				src/handle_elf_64.c				\
				src/symbol_prefix_rank.c		\
				src/check_sym_name.c			\
				src/check_file_integrity_64.c	\
				src/print_symbols_64.c			\
				src/get_symbol_type_64.c		\

TEST_SRC	=	tests/test_symbol_prefix_rank.c			\
				tests/test_open_file.c					\

OBJ			=	$(SRC:.c=.o)	\
				$(MAIN:.c=.o)	\

COV_DIR		=	tests/gcovr
TEST_FLAGS	=	 -Wall -Wextra --coverage -lcriterion -I./include
GCOVR_FLAGS	=	--exclude tests/ --sort-uncovered --print-summary

all: 	$(NAME)

$(NAME): $(OBJ)
	cc -o $(NAME) $(OBJ) -I./include

%.o: %.c
	cc -g3 -W -Wall -Wextra -o $@ -c $<

clean:
	rm -rf *.dSYM
	rm -f *.gcda
	rm -f *.gcno
	rm -f $(OBJ)

fclean: clean
	rm -f $(NAME)
	rm -f $(TEST_NAME)
	rm -rf $(COV_DIR)

re: fclean all clean

tests_run:
	make clean
	cc -o $(TEST_NAME) $(SRC) $(TEST_SRC) $(TEST_FLAGS)
	./$(TEST_NAME)

gcovr: tests_run
	rm -rf $(COV_DIR)/coverage.*
	mkdir -p $(COV_DIR)
	gcovr $(GCOVR_FLAGS) --html --html-details -o $(COV_DIR)/coverage.html
	make clean

.PHONY: all clean fclean re
