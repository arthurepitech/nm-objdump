/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** symbol_prefix_rank
*/

#include "../include/my_nm.h"
#include <ctype.h>

int symbol_prefix_rank(const char *name)
{
    if (isupper(name[0]))
        return 1;
    if (name[0] == '_') {
        if (name[1] == '_')
            return 3;
        return 2;
    }
    return 4;
}
