##
## EPITECH PROJECT, 2024
## my_nm
## File description:
## Makefile
##

NAME		=	my_nm
TEST_NAME	=	unit_tests

SRC			=	src/main.c				\
				src/my_nm.c				\
				src/open_file.c			\
				src/get_file_memory.c	\
				src/get_file_stat.c		\
				src/process_elf_file.c	\
				src/is_elf_file.c		\
				src/handle_elf_32.c		\
				src/handle_elf_64.c		\

TEST_SRC	=	tests/tests_nm.c		\

OBJ			=	$(SRC:.c=.o)

COV_DIR		=	tests/gcovr
TEST_FLAGS	=	 -Wall -Wextra --coverage -lcriterion -I./include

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
	gcovr --exclude tests/ --sort-uncovered --print-summary --html --html-details -o $(COV_DIR)/coverage.html
	make clean

.PHONY: all clean fclean re
