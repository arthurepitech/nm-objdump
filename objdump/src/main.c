/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** main
*/

#include "../include/my_objdump.h"

int number_of_files(my_objdump_t *objdump)
{
    int i = 0;

    while (objdump->files_path[i] != NULL)
        i++;
    return i;
}

int run_objdump(my_objdump_t *objdump, char **av, int ac)
{
    if (ac < 3) {
        if (my_objdump("a.out", objdump) != 0) {
            destroy_my_objdump(objdump);
            return 84;
        } else {
            destroy_my_objdump(objdump);
            return 0;
        }
    }
    for (int i = 0; i < number_of_files(objdump); i++) {
        if (my_objdump(objdump->files_path[i], objdump) != 0) {
            destroy_my_objdump(objdump);
            return 84;
        }
    }
    destroy_my_objdump(objdump);
    return 0;
}

int main(int ac, char **av)
{
    my_objdump_t *objdump = init_my_objdump(ac, av);

    if (objdump->flags[0] == '\0' || objdump == NULL) {
        destroy_my_objdump(objdump);
        return print_help();
    }
    return run_objdump(objdump, av, ac);
}
