/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** get_files_path
*/

#include "../include/my_objdump.h"

char **get_files_path(int ac, char **av)
{
    char **files_path = malloc(sizeof(char *) * (ac + 1));
    int len = 0;

    if (files_path == NULL)
        return NULL;
    for (int i = 1; i < ac; i++) {
        if (av[i][0] != '-') {
            files_path[len] = av[i];
            len++;
        }
    }
    files_path[ac] = NULL;
    return files_path;
}
