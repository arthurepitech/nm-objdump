/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** main
*/

#include "../include/my_objdump.h"

int main(int ac, char **av)
{
    my_objdump_t *objdump = init_my_objdump(ac, av);
    int return_value = 0;
    char *flags = get_flags(ac, av);

    if (flags == NULL) {
        destroy_my_objdump(objdump);
        return print_help();
    }
    if (ac < 3) {
        my_objdump("a.out");
        destroy_my_objdump(objdump);
        return 0;
    }
    for (int i = 1; i < ac; i++) {
        if (my_objdump(av[i]) != 0)
            return_value = 84;
    }
    destroy_my_objdump(objdump);
    return return_value;
}
