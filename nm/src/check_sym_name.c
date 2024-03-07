/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** check_sym_name
*/

#include "../include/my_nm.h"

bool check_sym_name(char *name)
{
    if (name[0] == '_')
        return (true);
    if (name[0] >= 'a' && name[0] <= 'z')
        return (true);
    if (name[0] >= 'A' && name[0] <= 'Z')
        return (true);
    return (false);
}
