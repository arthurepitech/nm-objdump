/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** get_flags
*/

#include "../include/my_objdump.h"

char *check_flags(char *av, char *flags)
{
    int actual_flag = my_strlen(flags);

    for (int i = 1; av[i] != '\0'; i++) {
        if (av[i] == 'f') {
            flags[actual_flag] = 'f';
            actual_flag++;
            continue;
        }
        if (av[i] == 's') {
            flags[actual_flag] = 's';
            actual_flag++;
            continue;
        }
        printf("Invalid flag %c\n", av[i]);
        exit(84);
    }
    return flags;
}

char *get_flags(int ac, char **av)
{
    char *flags = malloc(sizeof(char) * 3);
    bool is_add = false;

    for (int i = 1; i < ac; i++) {
        if (strcmp(av[i], "--file-headers") == 0) {
            flags = check_flags("-f", flags);
            is_add = true;
        }
        if (strcmp(av[i], "--full-contents") == 0) {
            flags = check_flags("-s", flags);
            is_add = true;
        }
        if (av[i][0] == '-' && is_add == false) {
            flags = check_flags(av[i], flags);
        }
    }
    return flags;
}
