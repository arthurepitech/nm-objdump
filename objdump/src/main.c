/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** main
*/

#include "../include/my_objdump.h"

int main(int ac, char **av)
{
    int return_value = 0;
    char *flags = get_flags(ac, av);

    printf("flags: %s\n", flags);
    if (flags == NULL)
        return print_help();
    if (ac < 3)
        return my_objdump("a.out");
    for (int i = 1; i < ac; i++) {
        if (my_objdump(av[i]) != 0)
            return_value = 84;
    }
    return return_value;
}
