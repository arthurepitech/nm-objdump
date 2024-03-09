##
## EPITECH PROJECT, 2024
## my_objdump
## File description:
## Makefile
##

NAME		=	my_objdump
TEST_NAME	=	unit_tests

SRC			=	src/main.c						\
				src/init_my_objdump.c			\
				src/destroy_my_objdump.c		\
				src/print_help.c				\
				src/get_files_path.c			\
				src/get_flags.c					\
				src/my_strlen.c					\
				src/my_objdump.c				\
				src/is_elf_file.c 				\
				src/get_file_stat.c				\
				src/get_file_memory.c			\
				src/display_file_headers.c 		\
				src/display_section_contents.c	\

OBJ			=	$(SRC:.c=.o)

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
