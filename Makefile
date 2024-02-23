##
## EPITECH PROJECT, 2024
## nmobjdump
## File description:
## Makefile
##

all: nm objdump

nm:
	make -C nm/
	cp nm/my_nm .

objdump:
	make -C objdump/
	cp objdump/my_objdump .

clean:
	make -C nm/ clean
	make -C objdump/ clean

fclean: clean
	make -C nm/ fclean
	make -C objdump/ fclean
	rm -f my_nm
	rm -f my_objdump

re: fclean all

tests_run:
	make -C nm/ tests_run
	make -C objdump/ tests_run

gcovr:
	make -C nm/ gcovr
	make -C objdump/ gcovr

.PHONY: all nm objdump re tests_run gcovr clean fclean
