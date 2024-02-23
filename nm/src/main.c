/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** main
*/

#include "../include/my_nm.h"

int main(int ac, char **av)
{
    int return_value = 0;
    if (ac < 2) {
        return my_nm("a.out");
    }
    for (int i = 1; i < ac; i++) {
        if (my_nm(av[i]) != 0)
            return_value = 84;
    }
    return return_value;
}
